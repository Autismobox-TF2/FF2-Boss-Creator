// A rocket of the boss turns to follow an enemy who runs away
import { COLORS as C, during, go, mix, part, rocket, wave } from '../kit.js';
import { launcher } from '../things.js';

export default {
  seconds: 3.5, still: 1.6,
  draw(s, t) {
    const END = 2.3, path = p => [mix(1.8, 4.2, p), 1.5 + Math.sin(p * 3.14) * 0.95 - p * 0.7, mix(0.8, 0.4, p)], p = part(t, 0.8, END), run = go(t, 0.7, 2.2);
    s.boss([0.8, 1.7], { look: 0.8, reach: during(t, 0.3, 1.2), hold: launcher });
    if (t > 0.8 && t < END) {
      const [a, b] = [s.spot(path(p)), s.spot(path(p + 0.02))];
      s.thing(path(p), rocket, { turn: Math.atan2(b[1] - a[1], b[0] - a[0]), front: 0.2, shadow: 0.1 });
      for (let i = 1; i < 9; i++) if (p > i * 0.035) s.thing(path(p - i * 0.035), b => b.circle(0, 0, 0.04 + i * 0.008, C.white), { alpha: 0.7 * (1 - i / 9) });
    }
    s.explosion([4.2, 0.8, 0.4], t - END, 1.2, 2);
    s.fling([mix(3, 4.3, run), mix(2.4, 0.8, run)], { kind: 'scout', look: 0.4, step: t > 0.7 && t < 2.2 ? wave(t, 0.26) : 0 }, t - END);
  },
};
