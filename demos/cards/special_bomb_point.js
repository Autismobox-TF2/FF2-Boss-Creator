// A minion carries a bomb to the control point, which blows up
import { COLORS as C, go, land, mix, wave } from '../kit.js';
import { bomb, point } from '../things.js';

export default {
  seconds: 5, still: 2.3,
  draw(s, t) {
    const TAKE = 1.1, PUT = 3, BOOM = 3.7, x = mix(0.7, 3.9, go(t, 0.3, TAKE) * 0.25 + go(t, TAKE + 0.1, PUT) * 0.75), has = t >= TAKE && t < PUT;
    s.thing([4, 1.6], b => point(b, 'red'), { front: -5, size: 0.95 });
    s.man([t < PUT ? x : mix(3.9, 2.2, go(t, PUT + 0.1, 3.7)), 1.75], { kind: 'heavy', team: 'blu', look: t < PUT ? 0.8 : -0.8, step: (t > 0.3 && t < PUT) || (t > PUT + 0.1 && t < 3.7) ? wave(t, 0.32) : 0, arms: has ? 1 : 0 }, { squash: land(t - TAKE) + land(t - PUT) * 0.5 });
    if (t < BOOM) s.thing(t < TAKE ? [1.5, 1.8] : has ? [x, 1.8, 0.95] : [4, 1.62, 0.05], bomb, { size: 1.5, shadow: has ? 0 : 0.25, front: has ? 0.2 : 0, squash: land(t - PUT), tint: [C.red, t > PUT ? 0.4 + wave(t, 0.2, 0.4) : 0] });
    s.explosion([4, 1.6, 0.3], t - BOOM, 2.4, 3);
  },
};
