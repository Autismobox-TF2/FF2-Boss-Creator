// The boss sees what they rolled, and may roll again
import { COLORS as C, during, land, part } from '../kit.js';
import { bomb, die, heart, key } from '../things.js';

const bomb3 = b => b.at(0, 0.18, bomb);

export default {
  seconds: 5, still: 1.7,
  draw(s, t) {
    const A = [0.4, 1], B = [2.4, 3], p = t < 2.2 ? part(t, ...A) : part(t, ...B), n = t < 2.2 ? 1 : 6, down = during(t, 2.15, 2.4, 0.08);
    s.boss([1.2, 1.7], { look: 0.8, arms: during(t, 3.3, 4.4) }, { squash: land(t - 1.3) * 0.4 + land(t - 3.3) * 0.7 });
    s.thing([3.1, 1.8, Math.sin(p * 3.14) * 1.1], b => die(b, n, -5 * (1 - p), 0.2 - (1 - p) * 1.4), { size: 1.7, shadow: 0.36, squash: land(t - A[1]) + land(t - B[1]) });
    s.thing([4.4, 2.1, 0.1], b => key(b, down, down > 0.5 ? C.fireLight : C.white), { size: 1.7 });
    s.sign([3.1, 1.8], bomb3, t - 1.15, { long: 1, high: 1.1, size: 1.3 }); s.sign([3.1, 1.8], heart, t - 3.15, { long: 1.5, high: 1.1, size: 1.6 }); s.heal([1.2, 1.7], t - 3.3, 0.7);
  },
};
