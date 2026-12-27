// The boss walks over a dropped weapon, and uses it
import { COLORS as C, go, land, mix, wave } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 4.4, still: 2.3,
  draw(s, t) {
    const TAKE = 1.6, has = t >= TAKE, x = mix(0.8, 2.3, go(t, 0.7, TAKE));
    if (!has) s.thing([2.8, 1.8, 0.05], b => launcher(b), { shadow: 0.28, size: 1.1 });
    s.boss([x, 1.7], { look: 0.8, step: t > 0.7 && t < TAKE ? wave(t, 0.4) : 0, reach: go(t, TAKE - 0.2, TAKE + 0.2), hold: has ? b => b.at(0, 0, launcher, { size: 1.35 }) : null }, { squash: land(t - TAKE) + land(t - 2.4) * 0.3 });
    s.crumbs([2.8, 1.8, 0.2], t - TAKE, [C.white, C.khaki]);
    s.rocket([3.6, 1.6, 0.8], [4.6, 1.6, 0.4], t, 2.4, 2.75);
    s.fling([4.6, 1.6], { kind: 'pyro', look: -0.8 }, t - 2.75);
  },
};
