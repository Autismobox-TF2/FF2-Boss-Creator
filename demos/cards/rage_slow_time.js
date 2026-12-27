// The whole game goes slower for a while
import { COLORS as C, clamp, during, land, mix, part, wave } from '../kit.js';
import { clock } from '../things.js';

export default {
  seconds: 5.2, still: 2.6,
  draw(s, t) {
    // Half speed between 1.4 and 3.8
    const slow = u => u - 0.65 * (clamp(u, 1.4, 3.8) - 1.4), g = slow(t), on = during(t, 1.3, 3.7, 0.2);
    s.boss([0.8, 1.7], { look: 0.8, arms: during(t, 0.9, 1.6) }, { squash: land(t - 1.35) * 0.6 });
    s.man([mix(2.1, 4.6, part(g, 0, 3.7)), 2.4], { kind: 'scout', look: 0.8, step: wave(g, 0.32), arms: 0.2 });
    s.rocket([1.9, 1, 0.6], [4.6, 1, 0.5], g, 1.1, 2, { seed: 3 });
    s.thing([2.9, 0.3, 0.75], b => clock(b, g / 1.5 % 1, on > 0.5 ? C.iceDark : C.fire), { front: 4, size: 1.1 });
    s.cover(C.iceDark, on * 0.18);
  },
};
