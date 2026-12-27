// The spell doesn't work in midair, and works after landing
import { during, hop, land } from '../kit.js';
import { bolt, spell } from '../things.js';

export default {
  unit: 62, seconds: 4.6, still: 1.1,
  draw(s, t) {
    const UP = 0.5, DOWN = 1.8, YES = 2.8, h = hop(t, UP, DOWN, 1.25), air = t > UP && t < DOWN;
    s.boss([1.4, 2, h], { look: 0.8, arms: air ? 0.5 : 0, crouch: during(t, 0.2, 0.45, 0.1) * 0.5, reach: during(t, YES - 0.2, YES + 0.3, 0.2) }, { squash: land(t - DOWN) + land(t - YES) * 0.5 });
    s.puff([1.4, 2], t - DOWN);
    spell(s, [2.65, 2, 1.7], bolt, t, { no: [1], yes: YES });
    s.effect([1.4, 2], t - YES);
    if (t > YES && t < YES + 0.45) s.zap([2.2, 2, 0.8], [4.1, 2, 0.6], t, 3);
    s.hurt([4.2, 2], { kind: 'soldier' }, t - YES - 0.05);
  },
};
