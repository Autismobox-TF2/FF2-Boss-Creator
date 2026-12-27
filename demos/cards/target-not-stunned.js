// The spell doesn't work while the boss is stunned, and works right after
import { during, land, part, wave } from '../kit.js';
import { bolt, spell } from '../things.js';

export default {
  unit: 72, seconds: 4.8, still: 1.2,
  draw(s, t) {
    const OFF = 2.2, YES = 3.1, on = t < OFF, w = on ? wave(t, 1.1) : 0;
    s.boss([1.3 + w * 0.04, 1.8], { look: on ? w * 0.5 : 0.8, crouch: on ? 0.3 : 0, reach: during(t, YES - 0.2, YES + 0.3, 0.2) }, { turn: w * 0.07, squash: land(t - OFF) + land(t - YES) * 0.5 });
    s.stars([1.3, 1.8], t, 1.3, 1 - part(t, OFF - 0.1, OFF + 0.1));
    spell(s, [2.35, 1.8, 1.65], bolt, t, { no: [1], yes: YES });
    s.effect([1.3, 1.8], t - YES);
    if (t > YES && t < YES + 0.45) s.zap([2.1, 1.8, 0.8], [3.9, 1.8, 0.6], t, 3);
    s.hurt([4, 1.8], { kind: 'soldier' }, t - YES - 0.05);
  },
};
