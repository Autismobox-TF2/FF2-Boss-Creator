// A player walks against a step, and only gets up with a jump
import { COLORS as C, go, hop, land, mix, part, wave } from '../kit.js';

export default {
  seconds: 4.8, still: 1.9,
  draw(s, t) {
    const J = 2.7, up = part(t, J, J + 0.6), x = t < J ? go(t, 0.7, 1.5, 0.8, 2.15) - (t > 1.5 ? Math.abs(wave(t, 0.8, 0.09)) : 0) : go(t, J, J + 0.6, 2.1, 3) + go(t, 3.4, 4.1, 0, 0.9);
    s.thing([2.4, 2.3], b => b.box(0, -0.35 - 1.1, 3.4, 1.1, C.metal, 0.02).box(0, -0.35, 3.4, 0.35, C.metalDark, 0.02), { front: -1.2 });
    s.effect([0.9, 1.7], t - 0.2);
    s.man([x, 1.8, t < J ? 0 : up < 1 ? mix(0, 0.35, up) + hop(t, J, J + 0.6, 0.55) : 0.35], { kind: 'soldier', look: 0.8, step: t < J || t > 3.4 && t < 4.1 ? wave(t, 0.35) : 0, arms: up > 0 && up < 1 ? 0.7 : 0 }, { squash: land(t - J - 0.6), shadow: up > 0 ? 0 : 0.24 });
    s.crumbs([2.4, 1.8, 0.1], t - 1.5, C.smoke, { spread: 0.4 });
  },
};
