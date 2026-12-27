// The boss throws a saw blade that hurts everyone in its way
import { COLORS as C, during, go, mix, part } from '../kit.js';
import { saw } from '../things.js';

export default {
  seconds: 3, still: 1.5,
  draw(s, t) {
    const p = part(t, 0.8, 2.1);
    s.boss([0.8, 1.7], { look: 0.8, reach: during(t, 0.65, 0.95, 0.15) });
    if (t > 0.35) s.thing([mix(1.6, 6.4, p), 1.75], b => saw(b, t), { shadow: 0.34, front: 0.2, alpha: go(t, 0.35, 0.5) });
    s.fling([3, 1.65], { kind: 'soldier', look: -0.8 }, t - 1.25);
    s.fling([4.2, 1.8], { kind: 'engineer', look: -0.8 }, t - 1.62);
    s.crumbs([3, 1.7, 0.4], t - 1.25, [C.red, C.redDark], { seed: 2, spread: 0.8 }); s.crumbs([4.2, 1.8, 0.4], t - 1.62, [C.red, C.redDark], { seed: 5, spread: 0.8 });
  },
};
