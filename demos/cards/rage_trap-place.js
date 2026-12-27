// The boss puts a saw blade on the ground, and whoever touches it gets hurt
import { COLORS as C, during, go, land, mix, wave } from '../kit.js';
import { saw } from '../things.js';

export default {
  seconds: 3.8, still: 2.9,
  draw(s, t) {
    const TOUCH = 2.6, x = mix(4.6, 3.05, go(t, 1.7, TOUCH));
    s.boss([0.9, 1.7], { look: 0.8, reach: during(t, 0.5, 1, 0.25) });
    if (t > 0.9) s.thing([2.4, 1.7], b => saw(b, t > 1.4 ? t : 0), { shadow: 0.36, squash: land(t - 0.9), size: 1.1 });
    s.puff([2.4, 1.7], t - 0.85, C.metalLight);
    s.fling([t < TOUCH ? x : 3.05, 1.75], { kind: 'scout', look: -0.8, step: t > 1.7 && t < TOUCH ? wave(t, 0.3) : 0 }, t - TOUCH);
    s.crumbs([2.9, 1.75, 0.4], t - TOUCH, [C.red, C.redDark], { spread: 0.8, size: 0.05 });
  },
};
