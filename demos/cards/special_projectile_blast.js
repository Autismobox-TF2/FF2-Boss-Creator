// A ball of the boss doesn't have to hit: it explodes when it gets close to enemies
import { COLORS as C, during, go, mix, part } from '../kit.js';
import { bat } from '../things.js';

export default {
  seconds: 3, still: 1.6,
  draw(s, t) {
    const p = part(t, 0.8, 1.6), at = [3.5, 1.7, 0.75];
    s.boss([0.8, 1.7], { look: 0.8, right: go(t, 0.35, 0.6) * (1 - go(t, 0.7, 0.85)), reach: during(t, 0.72, 0.95, 0.12), hold: bat, aim: -1.15 + during(t, 0.72, 0.95, 0.12) * 1.2 });
    if (t > 0.8 && t < 1.6) s.thing([mix(1.8, at[0], p), 1.7, 0.75 + 0.5 * p * (1 - p)], b => b.circle(0, 0, 0.1, C.white).line([[-0.06, -0.05], [0.06, 0.05]], 0.02, C.red), { shadow: 0.09, front: 0.3 });
    s.ring([3.5, 1.7], 0.85, C.fireLight, during(t, 1.2, 1.6, 0.15) * 0.8, 0.04);
    s.explosion(at, t - 1.6, 1.8, 3);
    s.fling([4.2, 1.2], { kind: 'pyro', look: -0.8 }, t - 1.65); s.fling([3.9, 2.4], { kind: 'soldier', look: -0.8 }, t - 1.65);
  },
};
