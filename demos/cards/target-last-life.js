// The spell only works once the boss has one life left
import { COLORS as C, during, land, shake } from '../kit.js';
import { bolt, heart, launcher, leftward, spell } from '../things.js';

export default {
  unit: 66, seconds: 5.2, still: 3.4,
  draw(s, t) {
    const HIT = 2.2, YES = 3.5, one = t > HIT;
    s.boss([1.3 + shake(t - HIT), 1.9], { look: 0.8, right: during(t, 0.8, 1.3, 0.2), reach: during(t, YES - 0.2, YES + 0.3, 0.2), arms: during(t, HIT, HIT + 0.35, 0.1) }, { squash: land(t - HIT) + land(t - YES) * 0.5 });
    s.rocket([4.1, 1.9, 0.65], [1.6, 1.9, 0.7], t, 1.75, HIT, { blast: 0.7 });
    [0.98, 1.62].forEach((x, n) => { if (!n || !one) s.thing([x, 1.9, 1.6], heart, { front: 4, size: 1.2, squash: n ? 0 : land(t - HIT) }); });
    s.crumbs([1.62, 1.9, 1.6], t - HIT, [C.red, C.redDark], { spread: 0.6 });
    spell(s, [2.4, 1.9, 1.95], bolt, t, { no: [1], yes: YES });
    s.effect([1.3, 1.9], t - YES);
    if (t > YES && t < YES + 0.45) s.zap([2.1, 1.9, 0.8], [4.1, 1.9, 0.6], t, 3);
    s.hurt([4.2, 1.9], { kind: 'soldier', reach: during(t, 1.5, 2, 0.2), hold: leftward(launcher) }, t - YES - 0.05);
  },
};
