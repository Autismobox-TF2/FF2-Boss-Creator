// Teammates close to a player glow too, and the one further away does not
import { COLORS as C, during, go, land, wave } from '../kit.js';
import { bolt } from '../things.js';

export default {
  seconds: 4.4, still: 2.6,
  draw(s, t) {
    const on = during(t, 0.8, 3.7), x = go(t, 1.5, 2.3, 4.4, 3.3);
    s.effect([2, 1.7], t - 0.6);
    s.ring([2, 1.7], 1.6, C.fireLight, on * 0.9, 0.06);
    s.man([2, 1.7], { kind: 'soldier', arms: during(t, 0.6, 1.2) }, { squash: land(t - 0.7), outline: on > 0.5 ? C.fireLight : undefined });
    s.man([1, 1.2], { kind: 'medic', look: 0.6 }, { outline: on > 0.5 ? C.fireLight : undefined });
    s.man([x, 2.1], { kind: 'scout', look: -0.8, step: t > 1.5 && t < 2.3 ? wave(t, 0.3) : 0 }, { squash: land(t - 2.2), outline: on > 0.5 && x < 3.5 ? C.fireLight : undefined });
    s.man([4.5, 0.9], { kind: 'heavy', look: -0.6 });
    for (const [p, from] of [[[2, 1.7], 0.8], [[1, 1.2], 1], [[3.3, 2.1], 2.2]]) s.sign(p, bolt, t - from, { long: 1.1, high: 1.3, size: 0.8 });
  },
};
