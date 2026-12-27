// A Dispenser turns black and hurts the players who stand at it
import { COLORS as C, during, land, wave } from '../kit.js';
import { dispenser } from '../things.js';

export default {
  seconds: 4.4, still: 2.4,
  draw(s, t) {
    const bad = during(t, 1, 3.5);
    s.boss([0.7, 1.8], { arms: during(t, 0.4, 1.2), look: 0.8 }, { squash: land(t - 0.65) * 0.6 });
    s.thing([3.1, 1.1], dispenser, { shadow: 0.36, tint: [C.black, bad * 0.75], squash: land(t - 1.1) });
    if (t < 1) s.heal([2.35, 1.5], t, 0.5);
    [[2.3, 1.6, 'scout', 0.8], [3.95, 1.6, 'heavy', -0.8]].forEach(([x, y, kind, look], n) => s.hurt([x, y], { kind, look }, [1.4, 1.9, 2.4, 2.9].map(h => t - h - n * 0.2)));
    if (bad > 0.5) for (const [n, x] of [2.45, 3.75].entries()) s.beam([3.1, 1.1, 0.45], [x, 1.6, 0.5], 0.05, C.redDark, C.red, 0.6 + wave(t + n, 0.3, 0.3));
  },
};
